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

namespace Sulu\Page\Tests\Functional\Integration;

use PHPUnit\Framework\Attributes\CoversNothing;
use Sulu\Bundle\ContactBundle\Entity\Contact;
use Sulu\Bundle\SecurityBundle\Entity\Permission;
use Sulu\Bundle\SecurityBundle\Entity\Role;
use Sulu\Bundle\SecurityBundle\Entity\User;
use Sulu\Bundle\SecurityBundle\Entity\UserRole;
use Sulu\Bundle\TestBundle\Testing\SuluTestCase;
use Sulu\Content\Domain\Exception\WorkflowTransitionRequestPreValidationFailedException;
use Sulu\Content\Domain\Model\WorkflowTransitionRequest\WorkflowTransitionRequest;
use Sulu\Content\Domain\Repository\WorkflowTransitionRequestRepositoryInterface;
use Sulu\Page\Domain\Model\Page;
use Sulu\Page\Domain\Model\PageInterface;
use Sulu\Page\Infrastructure\Sulu\Admin\PageAdmin;
use Symfony\Bundle\FrameworkBundle\KernelBrowser;

/**
 * The admin saves with `preValidate=true` before it opens the request form. The save is the normal
 * one and only the pre-validators run afterwards, so nothing may change place or create a request.
 */
#[CoversNothing]
class PagePreValidateTest extends SuluTestCase
{
    private const TEMPLATE = 'review-seo';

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
        $id = $this->createDraft();

        $this->client->request(
            'PUT',
            $this->url($id, 'request_for_review'),
            [],
            [],
            [],
            $this->payload('Edited With Seo', true),
        );

        $this->assertHttpStatusCode(200, $this->client->getResponse());

        /** @var array{id: string, title: string, workflowPlace: string, activeWorkflowTransitionRequest: mixed} $content */
        $content = \json_decode((string) $this->client->getResponse()->getContent(), true);
        $this->assertSame($id, $content['id']);
        $this->assertSame('Edited With Seo', $content['title'], 'The content is saved as with any other save.');
        $this->assertSame('unpublished', $content['workflowPlace'], 'A check does not apply the transition.');
        $this->assertNull($content['activeWorkflowTransitionRequest']);
        $this->assertNull($this->findRequest($id));
    }

    public function testTriggerAfterThePassingSaveCreatesTheRequest(): void
    {
        $id = $this->createDraft();

        $this->client->request('PUT', $this->url($id, 'request_for_review'), [], [], [], $this->payload('Edited With Seo', true));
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

        /** @var array{workflowPlace: string} $content */
        $content = \json_decode((string) $this->client->getResponse()->getContent(), true);
        $this->assertSame('review', $content['workflowPlace']);

        $request = $this->findRequest($id);
        $this->assertNotNull($request);
        $this->assertSame(
            ['message' => 'Please review'],
            $request->getData(),
            'The request form travels in the body of the trigger, no longer in the save.',
        );
    }

    public function testFailingSaveAnswers422AndStillSavesTheContent(): void
    {
        $id = $this->createDraft(false);

        $this->client->request(
            'PUT',
            $this->url($id, 'request_for_review'),
            [],
            [],
            [],
            $this->payload('Edited Without Seo', false),
        );

        $response = $this->client->getResponse();
        $this->assertHttpStatusCode(422, $response);

        /** @var array{code?: int, id?: string, preValidationResults?: list<array{key: string, passed: bool}>} $content */
        $content = \json_decode((string) $response->getContent(), true);
        $this->assertSame(WorkflowTransitionRequestPreValidationFailedException::EXCEPTION_CODE_PRE_VALIDATION_FAILED, $content['code'] ?? null);
        $this->assertSame($id, $content['id'] ?? null);
        $this->assertSame([false], \array_column($content['preValidationResults'] ?? [], 'passed'));

        $this->client->request('GET', \sprintf('/admin/api/pages/%s?locale=en', $id));

        /** @var array{title: string, workflowPlace: string} $page */
        $page = \json_decode((string) $this->client->getResponse()->getContent(), true);
        $this->assertSame('Edited Without Seo', $page['title']);
        $this->assertSame('unpublished', $page['workflowPlace']);
        $this->assertNull($this->findRequest($id));
    }

    public function testCreatePassingAnswers201WithTheIdAndCreatesNoRequest(): void
    {
        $homepage = $this->createHomepage();

        $this->client->request(
            'POST',
            \sprintf(
                '/admin/api/pages?locale=en&webspace=sulu-io&parentId=%s&action=request_for_review&preValidate=true',
                $homepage->getId(),
            ),
            [],
            [],
            [],
            $this->payload('Created With Seo', true),
        );

        $this->assertHttpStatusCode(201, $this->client->getResponse());

        /** @var array{id: string, title: string, workflowPlace: string} $content */
        $content = \json_decode((string) $this->client->getResponse()->getContent(), true);
        $this->assertNotEmpty($content['id']);
        $this->assertSame('Created With Seo', $content['title']);
        $this->assertSame('unpublished', $content['workflowPlace']);
        $this->assertNull($this->findRequest($content['id']));
    }

    public function testPublishCheckWithoutTheLivePermissionIsForbidden(): void
    {
        $id = $this->createDraft();
        $this->createUserWithoutLivePermission();

        self::ensureKernelShutdown();

        $limitedClient = $this->createAuthenticatedClient(
            [],
            [
                'CONTENT_TYPE' => 'application/json',
                'HTTP_ACCEPT' => 'application/json',
                'PHP_AUTH_USER' => 'limiteduser',
                'PHP_AUTH_PW' => 'test',
            ],
        );

        $limitedClient->request('PUT', $this->url($id, 'publish'), [], [], [], $this->payload('Edited With Seo', true));

        $this->assertHttpStatusCode(403, $limitedClient->getResponse());
    }

    public function testCheckOfAnotherTransitionIsRefusedBeforeAnythingIsSaved(): void
    {
        $id = $this->createDraft();

        $this->client->request('PUT', $this->url($id, 'unpublish'), [], [], [], $this->payload('Must Not Be Saved', true));

        $this->assertHttpStatusCode(400, $this->client->getResponse());

        $this->client->request('GET', \sprintf('/admin/api/pages/%s?locale=en', $id));

        /** @var array{title: string} $page */
        $page = \json_decode((string) $this->client->getResponse()->getContent(), true);
        $this->assertSame('Draft With Seo', $page['title']);
    }

    public function testCheckWithoutAnActionIsRefused(): void
    {
        $id = $this->createDraft();

        $this->client->request(
            'PUT',
            \sprintf('/admin/api/pages/%s?locale=en&webspace=sulu-io&preValidate=true', $id),
            [],
            [],
            [],
            $this->payload('Must Not Be Saved', true),
        );

        $this->assertHttpStatusCode(400, $this->client->getResponse());
    }

    private function url(string $id, string $action, bool $preValidate = true): string
    {
        return \sprintf(
            '/admin/api/pages/%s?%s',
            $id,
            \http_build_query(['locale' => 'en', 'webspace' => 'sulu-io', 'action' => $action] + ($preValidate ? ['preValidate' => 'true'] : [])),
        );
    }

    private function findRequest(string $id): ?WorkflowTransitionRequest
    {
        return self::getContainer()->get(WorkflowTransitionRequestRepositoryInterface::class)->findOneBy([
            'resourceKey' => PageInterface::RESOURCE_KEY,
            'resourceId' => $id,
            'locale' => 'en',
        ]);
    }

    private function createDraft(bool $withSeo = true): string
    {
        $homepage = $this->createHomepage();

        $this->client->request(
            'POST',
            \sprintf('/admin/api/pages?locale=en&webspace=sulu-io&parentId=%s', $homepage->getId()),
            [],
            [],
            [],
            $this->payload('Draft With Seo', $withSeo),
        );
        $this->assertHttpStatusCode(201, $this->client->getResponse());

        /** @var array{id: string} $content */
        $content = \json_decode((string) $this->client->getResponse()->getContent(), true);

        return $content['id'];
    }

    private function payload(string $title, bool $withSeo): string
    {
        return (string) \json_encode([
            'template' => self::TEMPLATE,
            'title' => $title,
            'url' => '/page-precheck',
        ] + ($withSeo ? ['seo' => ['title' => 'Seo title', 'description' => 'Seo description']] : []));
    }

    private function createUserWithoutLivePermission(): void
    {
        $entityManager = self::getEntityManager();

        $role = new Role();
        $role->setName('Editor Without Live');
        $role->setSystem('Sulu');
        $entityManager->persist($role);

        $permission = new Permission();
        $permission->setRole($role);
        // 253 is every bit except `live` (2).
        $permission->setPermissions(253);
        $permission->setContext(PageAdmin::getPageSecurityContext('sulu-io'));
        $entityManager->persist($permission);

        $contact = new Contact();
        $contact->setFirstName('Limited');
        $contact->setLastName('User');
        $entityManager->persist($contact);

        $user = new User();
        $user->setUsername('limiteduser');
        $user->setSalt('');
        $user->setLocale('en');
        $user->setEmail('limiteduser@test.com');
        $user->setContact($contact);

        $passwordHasherFactory = self::getContainer()->get('security.password_hasher_factory');
        $user->setPassword($passwordHasherFactory->getPasswordHasher($user)->hash('test'));
        $entityManager->persist($user);

        $userRole = new UserRole();
        $userRole->setRole($role);
        $userRole->setUser($user);
        $userRole->setLocale((string) \json_encode(['en']));
        $user->addUserRole($userRole);
        $entityManager->persist($userRole);

        $entityManager->flush();
    }

    private function createHomepage(): PageInterface
    {
        $homepage = new Page('0199ee04-c220-784e-a6fa-ac985870f2d5');
        $homepage->setLft(0);
        $homepage->setRgt(1);
        $homepage->setDepth(0);
        $homepage->setWebspaceKey('sulu-io');
        self::getEntityManager()->persist($homepage);
        self::getEntityManager()->flush();

        return $homepage;
    }
}
