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

namespace Sulu\Page\Tests\Unit\Application\MessageHandler;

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
use Sulu\Page\Application\Message\ApplyWorkflowTransitionPageMessage;
use Sulu\Page\Application\MessageHandler\ApplyWorkflowTransitionPageMessageHandler;
use Sulu\Page\Domain\Event\PageWorkflowTransitionAppliedEvent;
use Sulu\Page\Domain\Model\PageInterface;
use Sulu\Page\Domain\Repository\PageRepositoryInterface;

#[CoversClass(ApplyWorkflowTransitionPageMessageHandler::class)]
class ApplyWorkflowTransitionPageMessageHandlerTest extends TestCase
{
    use ProphecyTrait;

    #[DataProvider('provideTransitions')]
    public function testCollectsTheAppliedEventForEveryOtherTransition(string $transition): void
    {
        $page = $this->createPage();

        $repository = $this->prophesize(PageRepositoryInterface::class);
        $repository->getOneBy(Argument::cetera())->willReturn($page);

        $contentWorkflow = $this->prophesize(ContentWorkflowInterface::class);
        $contentWorkflow->apply($page, ['locale' => 'en'], $transition)->shouldBeCalledOnce();

        $creator = $this->prophesize(WorkflowTransitionRequestCreator::class);
        $creator->create(Argument::cetera())->shouldNotBeCalled();

        $collector = $this->prophesize(DomainEventCollectorInterface::class);
        $collector->collect(Argument::that(
            static fn (PageWorkflowTransitionAppliedEvent $event): bool => $transition === $event->getWorkflowTransitionName(),
        ))->shouldBeCalledOnce();

        $handler = new ApplyWorkflowTransitionPageMessageHandler($repository->reveal(), $contentWorkflow->reveal(), $collector->reveal(), $creator->reveal());

        $this->assertSame($page, $handler(new ApplyWorkflowTransitionPageMessage(['uuid' => 'abc'], 'en', $transition)));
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
        $page = $this->createPage();

        $repository = $this->prophesize(PageRepositoryInterface::class);
        $repository->getOneBy(Argument::cetera())->willReturn($page);

        $contentWorkflow = $this->prophesize(ContentWorkflowInterface::class);
        $contentWorkflow->apply(Argument::cetera())->shouldNotBeCalled();

        $creator = $this->prophesize(WorkflowTransitionRequestCreator::class);
        $creator->create($page, 'en')
            ->willReturn(new WorkflowTransitionRequest('pages', 'abc', 'en', 'default', WorkflowTransitionRequestPlaceEnum::CREATED))
            ->shouldBeCalledOnce();

        $collector = $this->prophesize(DomainEventCollectorInterface::class);
        $collector->collect(Argument::cetera())->shouldNotBeCalled();

        $handler = new ApplyWorkflowTransitionPageMessageHandler($repository->reveal(), $contentWorkflow->reveal(), $collector->reveal(), $creator->reveal());

        $this->assertSame($page, $handler(new ApplyWorkflowTransitionPageMessage(['uuid' => 'abc'], 'en', $transition)));
    }

    /**
     * Without the admin there is no request that is submitted later, so the transition applies as before.
     */
    #[DataProvider('provideRequestsForReview')]
    public function testARequestForReviewAppliesTheTransitionWithoutTheAdmin(string $transition): void
    {
        $page = $this->createPage();

        $repository = $this->prophesize(PageRepositoryInterface::class);
        $repository->getOneBy(Argument::cetera())->willReturn($page);

        $contentWorkflow = $this->prophesize(ContentWorkflowInterface::class);
        $contentWorkflow->apply($page, ['locale' => 'en'], $transition)->shouldBeCalledOnce();

        $collector = $this->prophesize(DomainEventCollectorInterface::class);
        $collector->collect(Argument::cetera())->shouldNotBeCalled();

        $handler = new ApplyWorkflowTransitionPageMessageHandler($repository->reveal(), $contentWorkflow->reveal(), $collector->reveal(), null);
        $handler(new ApplyWorkflowTransitionPageMessage(['uuid' => 'abc'], 'en', $transition));
    }

    /**
     * @return iterable<string, array{string}>
     */
    public static function provideRequestsForReview(): iterable
    {
        yield 'request for review' => [WorkflowInterface::WORKFLOW_TRANSITION_REQUEST_FOR_REVIEW];
        yield 'request for review of a draft' => [WorkflowInterface::WORKFLOW_TRANSITION_REQUEST_FOR_REVIEW_DRAFT];
    }

    private function createPage(): PageInterface
    {
        $page = $this->prophesize(PageInterface::class);
        $page->getDimensionContents()->willReturn(new ArrayCollection());

        return $page->reveal();
    }
}
