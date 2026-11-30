<?php

/*
 * This file is part of Sulu.
 *
 * (c) Sulu GmbH
 *
 * This source file is subject to the MIT license that is bundled
 * with this source code in the file LICENSE.
 */

namespace Sulu\Article\Application\Message;

class ApplyWorkflowTransitionArticleMessage
{
    /**
     * @var array{
     *     uuid?: string,
     * }
     */
    private array $identifier;

    private string $locale;

    private string $transitionName;

    /**
     * @var array<string, mixed>
     */
    private array $workflowTransitionRequestData;

    private bool $preValidateOnly;

    /**
     * @param array{
     *     uuid?: string
     * } $identifier
     * @param array<string, mixed> $workflowTransitionRequestData
     */
    public function __construct(array $identifier, string $locale, string $transitionName, array $workflowTransitionRequestData = [], bool $preValidateOnly = false)
    {
        $this->identifier = $identifier;
        $this->locale = $locale;
        $this->transitionName = $transitionName;
        $this->workflowTransitionRequestData = $workflowTransitionRequestData;
        $this->preValidateOnly = $preValidateOnly;
    }

    /**
     * @return array{
     *     uuid?: string
     * }
     */
    public function getIdentifier(): array
    {
        return $this->identifier;
    }

    public function getLocale(): string
    {
        return $this->locale;
    }

    public function getTransitionName(): string
    {
        return $this->transitionName;
    }

    /**
     * @return array<string, mixed>
     */
    public function getWorkflowTransitionRequestData(): array
    {
        return $this->workflowTransitionRequestData;
    }

    /**
     * Only run the pre-validators of the transition: it is neither applied nor recorded.
     */
    public function isPreValidateOnly(): bool
    {
        return $this->preValidateOnly;
    }
}
