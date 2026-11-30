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

namespace Sulu\Content\UserInterface\Controller\Admin;

use Sulu\Content\Application\ContentWorkflow\ContentWorkflowInterface;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpKernel\Exception\BadRequestHttpException;

/**
 * Reads the `preValidate` flag the admin sets on a save to ask if the content passes the checks of
 * the action. Shared by the article, page and snippet controllers.
 *
 * @final
 *
 * @internal this class is internal and should not be extended from or used in another context
 */
class PreValidationRequest
{
    /**
     * Only the transitions the pre-validators gate can be asked about.
     *
     * @throws BadRequestHttpException
     */
    public static function isRequested(Request $request): bool
    {
        if (!$request->query->getBoolean(ContentWorkflowInterface::PRE_VALIDATE_QUERY_KEY)) {
            return false;
        }

        if (!\in_array($request->query->getString('action'), ContentWorkflowInterface::PRE_VALIDATE_TRANSITIONS, true)) {
            throw new BadRequestHttpException(\sprintf(
                'The "%s" parameter needs an "action" of: %s.',
                ContentWorkflowInterface::PRE_VALIDATE_QUERY_KEY,
                \implode(', ', ContentWorkflowInterface::PRE_VALIDATE_TRANSITIONS),
            ));
        }

        return true;
    }
}
