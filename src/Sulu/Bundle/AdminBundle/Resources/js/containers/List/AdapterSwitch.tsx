import React from 'react';
import {extendable} from '../../compat/extendable';
import ButtonGroup from '../../components/ButtonGroup';
import Button from '../../components/Button';
import listAdapterRegistry from './registries/listAdapterRegistry';

type Props = {
    adapters: Array<string>,
    currentAdapter: string,
    onAdapterChange: (adapter: string) => void,
};

interface AdapterSwitchSelf {
    handleAdapterChange: (adapter?: string | null | undefined) => void,
}

export default extendable(function AdapterSwitch(props: Props, self: AdapterSwitchSelf) {
    const {
        currentAdapter,
        adapters,
    } = props;

    if (adapters.length < 2) {
        return null;
    }

    return (
        <ButtonGroup>
            {adapters.map((adapter, index) => {
                const Adapter = listAdapterRegistry.get(adapter);

                return (
                    <Button
                        active={adapter === currentAdapter}
                        icon={Adapter.icon}
                        key={index}
                        onClick={self.handleAdapterChange}
                        value={adapter}
                    />
                );
            })}
        </ButtonGroup>
    );
}, {
    setup(self) {
        self.handleAdapterChange = (adapter?: string | null | undefined) => {
            if (!adapter || self.props.currentAdapter === adapter) {
                return;
            }

            self.props.onAdapterChange(adapter);
        };
    },
});
