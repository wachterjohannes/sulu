import React from 'react';
import {extendable} from '../../../compat/extendable';
import FormContainer from '../../../containers/Form';
import suggestionColumnStyles from './suggestionColumn.scss';
import type {FormStoreInterface} from '../../../containers';
import type {ReactNode} from 'react';

const noop = () => undefined;

type Props = {
    children?: ReactNode,
    heading?: string | null | undefined,
    store: FormStoreInterface | null | undefined,
};

/**
 * One column of the generate-with-suggestion dialog: an optional heading above a card, the
 * form fields rendered from a memory form store, and optional extra content below the fields.
 * While the store is not ready yet, the card just stays empty - the regenerate button carries
 * its own loading indicator instead.
 */
export default extendable(function SuggestionColumn(props: Props) {
    const {children, heading, store} = props;

    return (
        <div className={suggestionColumnStyles.column}>
            {heading && <div className={suggestionColumnStyles.heading}>{heading}</div>}

            <div className={suggestionColumnStyles.card}>
                {store && <FormContainer onSubmit={noop} store={store} />}

                {children}
            </div>
        </div>
    );
});
