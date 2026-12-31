import React, {Fragment} from 'react';
import {extendable} from '../../compat/extendable';
import {translate} from '../../utils/Translator';
import Icon from '../Icon';
import Tooltip from '../Tooltip';
import fieldMarkersStyles from './fieldMarkers.scss';

type Props = {
    multilingual: boolean,
    required: boolean,
};

/**
 * @internal
 */
export default extendable(function FieldMarkers({multilingual, required}: Props) {
    return (
        <Fragment>
            {required &&
                <span className={fieldMarkersStyles.required}>
                    <Tooltip label={translate('sulu_admin.required_field')}>
                        <span aria-label={translate('sulu_admin.required_field')}>*</span>
                    </Tooltip>
                </span>
            }
            {!multilingual &&
                <span className={fieldMarkersStyles.multilingual}>
                    <Tooltip label={translate('sulu_admin.applies_to_all_locales')}>
                        <span
                            aria-label={translate('sulu_admin.applies_to_all_locales')}
                            className={fieldMarkersStyles.multilingualIcon}
                        >
                            <Icon aria-hidden={true} name="su-globe" />
                        </span>
                    </Tooltip>
                </span>
            }
        </Fragment>
    );
}, {
    alwaysRenders: true,
    defaultProps: {
        multilingual: true,
        required: false,
    },
});
