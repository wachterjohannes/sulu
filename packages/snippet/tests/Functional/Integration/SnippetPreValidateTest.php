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

namespace Sulu\Snippet\Tests\Functional\Integration;

use PHPUnit\Framework\Attributes\CoversNothing;
use Sulu\Bundle\TestBundle\Testing\SuluTestCase;
use Sulu\Content\Domain\Exception\WorkflowTransitionRequestPreValidationFailedException;
use Sulu\Content\Domain\Model\WorkflowTransitionRequest\WorkflowTransitionRequest;
use Sulu\Content\Domain\Repository\WorkflowTransitionRequestRepositoryInterface;
use Sulu\Snippet\Domain\Model\SnippetInterface;
use Symfony\Bundle\FrameworkBundle\KernelBrowser;

/**
 * The admin saves with `preValidate=true` before it opens the request form. The save is the normal
 * one and only the pre-validators run afterwards, so nothing may change place or create a request.
 */
#[CoversNothing]
class SnippetPreValidateTest extends SuluTestCase
{
    private KernelBrowser $client;

    protected function setUp(): void
    {
        $this->client = $this->createAuthenticatedClient(
            [],
            ['CONTENT_TYPE' => 'application/json', 'HTTP_ACCEPT' => 'application/json'],
        );

        self::purgeDatabase();
    }

    public function testPassingSaveAnswersLikeANormalSaveAndCreatesNoRequest(): void
    {
        $id = $this->createDraft(false);

        $this->client->request('PUT', $this->url($id, 'request_for_review'), [], [], [], $this->payload('Edited With Description', true));

        $this->assertHttpStatusCode(200, $this->client->getResponse());

        /** @var array{id: string, title: string, workflowPlace: string} $content */
        $content = \json_decode((string) $this->client->getResponse()->getContent(), true);
        $this->assertSame($id, $content['id']);
        $this->assertSame('Edited With Description', $content['title']);
        $this->assertSame('unpublished', $content['workflowPlace'], 'A check does not apply the transition.');
        $this->assertNull($this->findRequest($id));
    }

    public function testFailingSaveAnswers422AndStillSavesTheContent(): void
    {
        $id = $this->createDraft(false);

        $this->client->request('PUT', $this->url($id, 'request_for_review'), [], [], [], $this->payload('Edited Without Description', false));

        $response = $this->client->getResponse();
        $this->assertHttpStatusCode(422, $response);

        /** @var array{code?: int, id?: string, preValidationResults?: list<array{key: string, passed: bool}>} $content */
        $content = \json_decode((string) $response->getContent(), true);
        $this->assertSame(WorkflowTransitionRequestPreValidationFailedException::EXCEPTION_CODE_PRE_VALIDATION_FAILED, $content['code'] ?? null);
        $this->assertSame($id, $content['id'] ?? null);
        $this->assertSame([false], \array_column($content['preValidationResults'] ?? [], 'passed'));

        $this->client->request('GET', \sprintf('/admin/api/snippets/%s?locale=en', $id));

        /** @var array{title: string, workflowPlace: string} $snippet */
        $snippet = \json_decode((string) $this->client->getResponse()->getContent(), true);
        $this->assertSame('Edited Without Description', $snippet['title']);
        $this->assertSame('unpublished', $snippet['workflowPlace']);
        $this->assertNull($this->findRequest($id));
    }

    public function testCreatePassingAnswers201WithTheIdAndCreatesNoRequest(): void
    {
        $this->client->request('POST', '/admin/api/snippets?locale=en&action=request_for_review&preValidate=true', [], [], [], $this->payload('Created With Description', true));

        $this->assertHttpStatusCode(201, $this->client->getResponse());

        /** @var array{id: string, workflowPlace: string} $content */
        $content = \json_decode((string) $this->client->getResponse()->getContent(), true);
        $this->assertNotEmpty($content['id']);
        $this->assertSame('unpublished', $content['workflowPlace']);
        $this->assertNull($this->findRequest($content['id']));
    }

    public function testTriggerAfterThePassingSaveCreatesTheRequestWithTheFormData(): void
    {
        $id = $this->createDraft(false);

        $this->client->request('PUT', $this->url($id, 'request_for_review'), [], [], [], $this->payload('Edited With Description', true));
        $this->assertHttpStatusCode(200, $this->client->getResponse());

        $this->client->request(
            'POST',
            $this->url($id, 'request_for_review', false),
            [],
            [],
            [],
            (string) \json_encode(['workflowTransitionRequestData' => ['message' => 'Please review']]),
        );
        $this->assertHttpStatusCode(200, $this->client->getResponse());

        $request = $this->findRequest($id);
        $this->assertNotNull($request);
        $this->assertSame(['message' => 'Please review'], $request->getData());
    }

    public function testCheckOfAnotherTransitionIsRefusedBeforeAnythingIsSaved(): void
    {
        $id = $this->createDraft(true);

        $this->client->request('PUT', $this->url($id, 'unpublish'), [], [], [], $this->payload('Must Not Be Saved', true));

        $this->assertHttpStatusCode(400, $this->client->getResponse());

        $this->client->request('GET', \sprintf('/admin/api/snippets/%s?locale=en', $id));

        /** @var array{title: string} $snippet */
        $snippet = \json_decode((string) $this->client->getResponse()->getContent(), true);
        $this->assertSame('Draft Snippet', $snippet['title']);
    }

    private function url(string $id, string $action, bool $preValidate = true): string
    {
        return \sprintf(
            '/admin/api/snippets/%s?%s',
            $id,
            \http_build_query(['locale' => 'en', 'action' => $action] + ($preValidate ? ['preValidate' => 'true'] : [])),
        );
    }

    private function findRequest(string $id): ?WorkflowTransitionRequest
    {
        return self::getContainer()->get(WorkflowTransitionRequestRepositoryInterface::class)->findOneBy([
            'resourceKey' => SnippetInterface::RESOURCE_KEY,
            'resourceId' => $id,
            'locale' => 'en',
        ]);
    }

    private function createDraft(bool $withDescription): string
    {
        $this->client->request('POST', '/admin/api/snippets?locale=en', [], [], [], $this->payload('Draft Snippet', $withDescription));
        $this->assertHttpStatusCode(201, $this->client->getResponse());

        /** @var array{id: string} $content */
        $content = \json_decode((string) $this->client->getResponse()->getContent(), true);

        return $content['id'];
    }

    private function payload(string $title, bool $withDescription): string
    {
        return (string) \json_encode([
            'template' => 'publish-required',
            'title' => $title,
        ] + ($withDescription ? ['description' => 'A description'] : []));
    }
}
