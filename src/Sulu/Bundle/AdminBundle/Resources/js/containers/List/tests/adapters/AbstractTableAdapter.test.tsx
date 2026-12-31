import React from 'react';
import {computed, decorate} from 'mobx';
import {render, screen} from '@testing-library/react';
import listAdapterDefaultProps from '../../../../utils/TestHelper/listAdapterDefaultProps';
import AbstractTableAdapter from '../../adapters/AbstractTableAdapter';
import type {Schema} from '../../types';

test('Should use the overridden schema of a subclass to render the header cells', () => {
    const schemaEntry = {
        filterType: null,
        filterTypeParameters: null,
        label: 'Overridden title',
        sortable: false,
        transformerTypeParameters: {},
        type: 'string',
        visibility: 'yes' as const,
    };

    class TestTableAdapter extends AbstractTableAdapter {
        get schema(): Schema {
            return {title: schemaEntry};
        }

        render() {
            return <table><thead><tr>{this.renderHeaderCells()}</tr></thead></table>;
        }
    }

    // computed values have to be overridden by computed values, like with the class components
    decorate(TestTableAdapter, {schema: computed});

    render(<TestTableAdapter {...listAdapterDefaultProps} />);

    expect(screen.getByText('Overridden title')).toBeInTheDocument();
});
