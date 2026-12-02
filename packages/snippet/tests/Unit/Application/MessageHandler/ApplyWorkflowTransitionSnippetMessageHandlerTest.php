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
use Sulu\Content\Application\WorkflowTransitionRequest\WorkflowTransitionRequestCreator;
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
    public function testCollectsTheAppliedEventForEveryOtherTransition(string $transition): void
    {
        $snippet = $this->createSnippet();

        $repository = $this->prophesize(SnippetRepositoryInterface::class);
        $repository->getOneBy(Argument::cetera())->willReturn($snippet);

        $contentWorkflow = $this->prophesize(ContentWorkflowInterface::class);
        $contentWorkflow->apply($snippet, ['locale' => 'en'], $transition)->shouldBeCalledOnce();

        $creator = $this->prophesize(WorkflowTransitionRequestCreator::class);
        $creator->create(Argument::cetera())->shouldNotBeCalled();

        $collector = $this->prophesize(DomainEventCollectorInterface::class);
        $collector->collect(Argument::that(
            static fn (SnippetWorkflowTransitionAppliedEvent $event): bool => $transition === $event->getWorkflowTransitionName(),
        ))->shouldBeCalledOnce();

        $handler = new ApplyWorkflowTransitionSnippetMessageHandler($repository->reveal(), $contentWorkflow->reveal(), $collector->reveal(), $creator->reveal());

        $this->assertSame($snippet, $handler(new ApplyWorkflowTransitionSnippetMessage(['uuid' => 'abc'], 'en', $transition)));
    }

    /**
     * @return iterable<string, array{string}>
     */
    public static function provideTransitions(): iterable
    {
        yield 'publish' => [WorkflowInterface::WORKFLOW_TRANSITION_PUBLISH];
        yield 'cancel review' => [WorkflowInterface::WORKFLOW_TRANSITION_CANCEL_REVIEW];
        yield 'reject' => [WorkflowInterface::WORKFLOW_TRANSITION_REJECT];
        yield 'reject of a draft' => [WorkflowInterface::WORKFLOW_TRANSITION_REJECT_DRAFT];
    }

    /**
     * The place changes when the request is submitted, which also logs the activity.
     */
    #[DataProvider('provideRequestsForReview')]
    public function testARequestForReviewOnlyCreatesTheRequest(string $transition): void
    {
        $snippet = $this->createSnippet();

        $repository = $this->prophesize(SnippetRepositoryInterface::class);
        $repository->getOneBy(Argument::cetera())->willReturn($snippet);

        $contentWorkflow = $this->prophesize(ContentWorkflowInterface::class);
        $contentWorkflow->apply(Argument::cetera())->shouldNotBeCalled();

        $creator = $this->prophesize(WorkflowTransitionRequestCreator::class);
        $creator->create($snippet, 'en')
            ->willReturn(new WorkflowTransitionRequest('snippets', 'abc', 'en', 'default', WorkflowTransitionRequestPlaceEnum::CREATED))
            ->shouldBeCalledOnce();

        $collector = $this->prophesize(DomainEventCollectorInterface::class);
        $collector->collect(Argument::cetera())->shouldNotBeCalled();

        $handler = new ApplyWorkflowTransitionSnippetMessageHandler($repository->reveal(), $contentWorkflow->reveal(), $collector->reveal(), $creator->reveal());

        $this->assertSame($snippet, $handler(new ApplyWorkflowTransitionSnippetMessage(['uuid' => 'abc'], 'en', $transition)));
    }

    /**
     * Without the admin there is no request that is submitted later, so the transition applies as before.
     */
    #[DataProvider('provideRequestsForReview')]
    public function testARequestForReviewAppliesTheTransitionWithoutTheAdmin(string $transition): void
    {
        $snippet = $this->createSnippet();

        $repository = $this->prophesize(SnippetRepositoryInterface::class);
        $repository->getOneBy(Argument::cetera())->willReturn($snippet);

        $contentWorkflow = $this->prophesize(ContentWorkflowInterface::class);
        $contentWorkflow->apply($snippet, ['locale' => 'en'], $transition)->shouldBeCalledOnce();

        $collector = $this->prophesize(DomainEventCollectorInterface::class);
        $collector->collect(Argument::cetera())->shouldNotBeCalled();

        $handler = new ApplyWorkflowTransitionSnippetMessageHandler($repository->reveal(), $contentWorkflow->reveal(), $collector->reveal(), null);
        $handler(new ApplyWorkflowTransitionSnippetMessage(['uuid' => 'abc'], 'en', $transition));
    }

    /**
     * @return iterable<string, array{string}>
     */
    public static function provideRequestsForReview(): iterable
    {
        yield 'request for review' => [WorkflowInterface::WORKFLOW_TRANSITION_REQUEST_FOR_REVIEW];
        yield 'request for review of a draft' => [WorkflowInterface::WORKFLOW_TRANSITION_REQUEST_FOR_REVIEW_DRAFT];
    }

    private function createSnippet(): SnippetInterface
    {
        $snippet = $this->prophesize(SnippetInterface::class);
        $snippet->getDimensionContents()->willReturn(new ArrayCollection());

        return $snippet->reveal();
    }
}
