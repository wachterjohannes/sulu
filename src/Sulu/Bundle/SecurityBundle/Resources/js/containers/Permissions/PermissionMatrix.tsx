import React from 'react';
import {toJS} from 'mobx';
import {extendable} from 'sulu-admin-bundle/compat/extendable';
import {Matrix} from 'sulu-admin-bundle/components';
import {translate} from 'sulu-admin-bundle/utils';
import {getActionIcon} from '../../utils/Permission';
import permissionsStyle from './permissions.scss';
import type {ReactNode} from 'react';
import type {MatrixValues} from 'sulu-admin-bundle/components/Matrix/types';
import type {Actions, SecurityContexts} from '../../stores/securityContextStore/types';
import type {ContextPermission} from './types';

type Props = {
    contextPermissions: Array<ContextPermission>,
    disabled: boolean,
    onChange: (value: Array<ContextPermission>) => void,
    securityContexts: SecurityContexts,
    subTitle?: string,
    title?: string,
};

type Self = {
    getMatrixValueFromContextPermission: (securityContextKey: string) => void,
    handleMatrixChange: (matrixValues: MatrixValues) => void,
    renderMatrixRow(rowIndex: number, securityContextKey: string, actions: Actions): ReactNode,
};

export default extendable(function PermissionMatrix({disabled, securityContexts, subTitle, title}: Props, self: Self) {
    const matrixValues = {};
    const matrixRows: Array<ReactNode> = [];

    Object.keys(securityContexts).map((securityContextKey, rowIndex) => {
        const actions = securityContexts[securityContextKey];
        matrixValues[securityContextKey] = self.getMatrixValueFromContextPermission(securityContextKey);

        matrixRows.push(self.renderMatrixRow(rowIndex, securityContextKey, actions));
    });

    return (
        <div className={permissionsStyle.matrixContainer}>
            {title &&
                <h2>{title}</h2>
            }
            {subTitle &&
                <h3>{subTitle}</h3>
            }
            <Matrix
                disabled={disabled}
                onChange={self.handleMatrixChange}
                values={matrixValues}
            >
                {matrixRows}
            </Matrix>
        </div>
    );
}, {
    defaultProps: {
        disabled: false,
    },
    setup(self) {
        self.getMatrixValueFromContextPermission = (securityContextKey) => {
            for (const contextPermission of self.props.contextPermissions) {
                if (securityContextKey === contextPermission.context) {
                    return contextPermission.permissions;
                }
            }

            return {};
        };

        self.handleMatrixChange = (matrixValues) => {
            const {onChange, contextPermissions} = self.props;
            const newContextPermissions = toJS(contextPermissions);

            Object.keys(matrixValues).map((matrixValuesKey) => {
                const matrixValue = matrixValues[matrixValuesKey];

                for (const contextPermission of newContextPermissions) {
                    if (matrixValuesKey === contextPermission.context) {
                        contextPermission.permissions = matrixValue;

                        return;
                    }
                }

                newContextPermissions.push({
                    'id': undefined,
                    'context': matrixValuesKey,
                    'permissions': matrixValue,
                });
            });

            onChange(newContextPermissions);
        };
    },
    methods: {
        renderMatrixRow(rowIndex: number, securityContextKey: string, actions: Actions) {
            const secondPointPosition = securityContextKey.indexOf('.', securityContextKey.indexOf('.') + 1) + 1;
            const title = securityContextKey.substring(secondPointPosition);

            return (
                <Matrix.Row key={'row-' + rowIndex} name={securityContextKey} title={title}>
                    {actions.map((action, itemIndex) => (
                        <Matrix.Item
                            icon={getActionIcon(action)}
                            key={'item-' + itemIndex}
                            name={action}
                            title={translate('sulu_security.' + action)}
                        />
                    ))}
                </Matrix.Row>
            );
        },
    },
});
