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
use Sulu\Content\Domain\Model\WorkflowInterface;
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
    public function testCollectsTheAppliedEventUnlessTheTransitionOnlyCreatesARequest(string $transition, int $expectedEvents): void
    {
        $page = $this->prophesize(PageInterface::class);
        $page->getDimensionContents()->willReturn(new ArrayCollection());
        $page = $page->reveal();

        $repository = $this->prophesize(PageRepositoryInterface::class);
        $repository->getOneBy(Argument::cetera())->willReturn($page);

        $contentWorkflow = $this->prophesize(ContentWorkflowInterface::class);
        $contentWorkflow->apply($page, ['locale' => 'en'], $transition)->shouldBeCalledOnce();

        $collector = $this->prophesize(DomainEventCollectorInterface::class);
        $collector->collect(Argument::type(PageWorkflowTransitionAppliedEvent::class))->shouldBeCalledTimes($expectedEvents);

        $handler = new ApplyWorkflowTransitionPageMessageHandler($repository->reveal(), $contentWorkflow->reveal(), $collector->reveal());

        $this->assertSame($page, $handler(new ApplyWorkflowTransitionPageMessage(['uuid' => 'abc'], 'en', $transition)));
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
