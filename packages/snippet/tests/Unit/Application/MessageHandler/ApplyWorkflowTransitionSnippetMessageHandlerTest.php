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
use Sulu\Content\Application\WorkflowTransitionRequest\ActiveWorkflowTransitionRequestProviderInterface;
use Sulu\Content\Domain\Model\WorkflowInterface;
use Sulu\Content\Domain\Model\WorkflowTransitionRequest\WorkflowTransitionRequest;
use Sulu\Content\Domain\Value\WorkflowTransitionRequest\WorkflowTransitionRequestPlaceEnum;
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

        $handler = new ApplyWorkflowTransitionSnippetMessageHandler($repository->reveal(), $contentWorkflow->reveal(), $collector->reveal(), $this->prophesize(ActiveWorkflowTransitionRequestProviderInterface::class)->reveal());

        $this->assertSame($snippet, $handler(new ApplyWorkflowTransitionSnippetMessage(['uuid' => 'abc'], 'en', $transition)));
    }

    #[DataProvider('provideRejects')]
    public function testLogsARejectOfACreatedRequestAsTheCancelItIs(string $transition, ?WorkflowTransitionRequestPlaceEnum $place, string $expectedActivity): void
    {
        $snippet = $this->prophesize(SnippetInterface::class);
        $snippet->getDimensionContents()->willReturn(new ArrayCollection());
        $snippet->getUuid()->willReturn('abc');
        $snippet = $snippet->reveal();

        $repository = $this->prophesize(SnippetRepositoryInterface::class);
        $repository->getOneBy(Argument::cetera())->willReturn($snippet);

        $request = null;
        if (null !== $place) {
            $request = $this->prophesize(WorkflowTransitionRequest::class);
            $request->getPlace()->willReturn($place);
            $request = $request->reveal();
        }
        $provider = $this->prophesize(ActiveWorkflowTransitionRequestProviderInterface::class);
        $provider->find(SnippetInterface::RESOURCE_KEY, 'abc', 'en')->willReturn($request);

        $contentWorkflow = $this->prophesize(ContentWorkflowInterface::class);
        $contentWorkflow->apply($snippet, ['locale' => 'en'], $transition)->shouldBeCalledOnce();

        $collector = $this->prophesize(DomainEventCollectorInterface::class);
        $collector->collect(Argument::that(
            static fn (SnippetWorkflowTransitionAppliedEvent $event): bool => $expectedActivity === $event->getWorkflowTransitionName(),
        ))->shouldBeCalledOnce();

        $handler = new ApplyWorkflowTransitionSnippetMessageHandler($repository->reveal(), $contentWorkflow->reveal(), $collector->reveal(), $provider->reveal());
        $handler(new ApplyWorkflowTransitionSnippetMessage(['uuid' => 'abc'], 'en', $transition));
    }

    /**
     * @return iterable<string, array{string, ?WorkflowTransitionRequestPlaceEnum, string}>
     */
    public static function provideRejects(): iterable
    {
        yield 'reject of a created request' => ['reject', WorkflowTransitionRequestPlaceEnum::CREATED, 'cancel_review'];
        yield 'reject of a draft with a created request' => ['reject_draft', WorkflowTransitionRequestPlaceEnum::CREATED, 'cancel_review_draft'];
        yield 'reject of an open request' => ['reject', WorkflowTransitionRequestPlaceEnum::OPEN, 'reject'];
        yield 'reject of a draft with an open request' => ['reject_draft', WorkflowTransitionRequestPlaceEnum::OPEN, 'reject_draft'];
        yield 'reject without a request' => ['reject', null, 'reject'];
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
