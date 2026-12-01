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

namespace Sulu\Snippet\Tests\Unit\Application\MessageHandler;

use Doctrine\Common\Collections\ArrayCollection;
use PHPUnit\Framework\Attributes\CoversClass;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;
use Prophecy\Argument;
use Prophecy\PhpUnit\ProphecyTrait;
use Sulu\Bundle\ActivityBundle\Application\Collector\DomainEventCollectorInterface;
use Sulu\Content\Application\ContentWorkflow\ContentWorkflowInterface;
use Sulu\Content\Domain\Model\WorkflowInterface;
use Sulu\Snippet\Application\Message\ApplyWorkflowTransitionSnippetMessage;
use Sulu\Snippet\Application\MessageHandler\ApplyWorkflowTransitionSnippetMessageHandler;
use Sulu\Snippet\Domain\Event\SnippetWorkflowTransitionAppliedEvent;
use Sulu\Snippet\Domain\Model\SnippetInterface;
use Sulu\Snippet\Domain\Repository\SnippetRepositoryInterface;

#[CoversClass(ApplyWorkflowTransitionSnippetMessageHandler::class)]
class ApplyWorkflowTransitionSnippetMessageHandlerTest extends TestCase
{
    use ProphecyTrait;

    #[DataProvider('provideTransitions')]
    public function testCollectsTheAppliedEventUnlessTheTransitionOnlyCreatesARequest(string $transition, int $expectedEvents): void
    {
        $snippet = $this->prophesize(SnippetInterface::class);
        $snippet->getDimensionContents()->willReturn(new ArrayCollection());
        $snippet = $snippet->reveal();

        $repository = $this->prophesize(SnippetRepositoryInterface::class);
        $repository->getOneBy(Argument::cetera())->willReturn($snippet);

        $contentWorkflow = $this->prophesize(ContentWorkflowInterface::class);
        $contentWorkflow->apply($snippet, ['locale' => 'en'], $transition)->shouldBeCalledOnce();

        $collector = $this->prophesize(DomainEventCollectorInterface::class);
        $collector->collect(Argument::type(SnippetWorkflowTransitionAppliedEvent::class))->shouldBeCalledTimes($expectedEvents);

        $handler = new ApplyWorkflowTransitionSnippetMessageHandler($repository->reveal(), $contentWorkflow->reveal(), $collector->reveal());

        $this->assertSame($snippet, $handler(new ApplyWorkflowTransitionSnippetMessage(['uuid' => 'abc'], 'en', $transition)));
    }

    /**
     * A request for review is logged when its request is submitted, which the request workflow does.
     *
     * @return iterable<string, array{string, int}>
     */
    public static function provideTransitions(): iterable
    {
        yield 'request for review' => [WorkflowInterface::WORKFLOW_TRANSITION_REQUEST_FOR_REVIEW, 0];
        yield 'request for review of a draft' => [WorkflowInterface::WORKFLOW_TRANSITION_REQUEST_FOR_REVIEW_DRAFT, 0];
        yield 'publish' => [WorkflowInterface::WORKFLOW_TRANSITION_PUBLISH, 1];
        yield 'cancel review' => [WorkflowInterface::WORKFLOW_TRANSITION_CANCEL_REVIEW, 1];
    }
}
