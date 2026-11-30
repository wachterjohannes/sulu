<?php

declare(strict_types=1);

/*
 * This file is part of Sulu.
 *
 * (c) Sulu GmbH
 *
 * This source file is subject to the MIT license that is bundled
 * with this source code in the file LICENSE.
 */

namespace Sulu\Content\Application\RequestWorkflow\PreValidator;

use Sulu\Content\Application\ContentMerger\ContentMergerInterface;
use Sulu\Content\Application\RequestWorkflow\RequestWorkflowResolverInterface;
use Sulu\Content\Domain\Exception\WorkflowTransitionRequestPreValidationFailedException;
use Sulu\Content\Domain\Model\DimensionContentCollectionInterface;
use Sulu\Content\Domain\Model\DimensionContentInterface;

/**
 * Runs the pre-validators of the request workflow that covers a content. Shared by the transition
 * subscriber and by the check the admin runs before it opens the request form.
 *
 * @final
 *
 * @internal this class is internal and should not be extended from or used in another context
 */
class PreValidationRunner
{
    public function __construct(
        private readonly RequestWorkflowResolverInterface $requestWorkflowResolver,
        private readonly ContentMergerInterface $contentMerger,
    ) {
    }

    /**
     * @template T of DimensionContentInterface
     *
     * @param T $dimensionContent the dimension the transition runs on
     * @param DimensionContentCollectionInterface<T>|null $dimensionContentCollection
     *
     * @throws WorkflowTransitionRequestPreValidationFailedException
     */
    public function run(DimensionContentInterface $dimensionContent, ?DimensionContentCollectionInterface $dimensionContentCollection = null): void
    {
        $workflow = $this->requestWorkflowResolver->resolveForContent($dimensionContent);
        if (null === $workflow) {
            return;
        }

        // The transition runs on the draft dimension alone, but what goes live is all its dimensions merged.
        $mergedDimensionContent = null !== $dimensionContentCollection
            ? $this->contentMerger->merge($dimensionContentCollection)
            : $dimensionContent;

        // Passed checks travel too, so the author sees what is done as well as what is left.
        $results = [];
        $passed = true;
        foreach ($workflow->preValidators as $key => $entry) {
            $context = new PreValidationContext($mergedDimensionContent, $entry['config'], $workflow->name);
            $result = $entry['pre_validator']->check($context);

            $results[] = [
                'key' => $key,
                'passed' => $result->approved,
                'messages' => $result->messagesToArray(),
            ];
            $passed = $passed && $result->approved;
        }

        if ($passed) {
            return;
        }

        throw new WorkflowTransitionRequestPreValidationFailedException(
            $results,
            (string) $dimensionContent->getResource()->getId(),
        );
    }
}
