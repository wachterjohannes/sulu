import React from 'react';
import {action, computed, decorate, observable} from 'mobx';
import classNames from 'classnames';
import log from 'loglevel';
import {extendable} from '../../compat/extendable';
import SingleSelect from '../SingleSelect';
import validateEmail from '../../utils/Email/validateEmail';
import urlStyles from './url.scss';

type Props = {
    defaultProtocol?: string,
    disabled: boolean,
    id?: string,
    onBlur?: () => void,
    onChange: (value?: string | null | undefined) => void,
    onProtocolChange?: (protocol?: string | null | undefined) => void,
    protocols: Array<string>,
    valid: boolean,
    value: string | null | undefined,
};

const DEFAULT_PROTOCOLS = ['http://', 'https://', 'ftp://', 'ftps://', 'mailto:', 'tel:'];

interface UrlSelf {
    callChangeCallback: () => void,
    handlePathBlur: () => void,
    handlePathChange: (event: React.SyntheticEvent<HTMLInputElement>) => void,
    handleProtocolChange: (protocol: string) => void,
    isValidUrl: (url?: string | null | undefined) => boolean,
    path: string | null | undefined,
    props: Props,
    selectedProtocol: string,
    setUrl: (url?: string | null | undefined) => void,
    url: string | undefined,
    validUrl: boolean,
}

const Url = extendable(function Url({disabled, id, protocols, valid}: Props, self: UrlSelf) {
    const urlClass = classNames(
        urlStyles.url,
        {
            [urlStyles.error]: !valid || !self.validUrl,
        }
    );

    return (
        <div className={urlClass}>
            <div className={urlStyles.protocols}>
                <SingleSelect
                    disabled={disabled}
                    onChange={self.handleProtocolChange}
                    skin="flat"
                    value={self.selectedProtocol}
                >
                    {protocols.map((protocol) => (
                        <SingleSelect.Option key={protocol} value={protocol}>{protocol}</SingleSelect.Option>
                    ))}
                </SingleSelect>
            </div>
            <input
                disabled={disabled}
                id={id}
                onBlur={self.handlePathBlur}
                onChange={self.handlePathChange}
                type="text"
                value={self.path || ''}
            />
        </div>
    );
}, {
    defaultProps: {
        disabled: false,
        protocols: DEFAULT_PROTOCOLS,
        valid: true,
    },
    methods: {
        componentDidMount() {
            const {value} = this.props;
            this.setUrl(value);
        },

        componentDidUpdate(prevProps: Props) {
            const {value} = this.props;
            if (prevProps.value !== value && !((this.selectedProtocol || this.path) && !value)) {
                this.setUrl(value);
            }
        },

        isValidUrl(url?: string | null | undefined) {
            if (!url) {
                return true;
            }

            if (this.selectedProtocol === 'mailto:') {
                return validateEmail(url.substring(7));
            }

            return true;
        },

        setUrl(url?: string | null | undefined) {
            if (!url) {
                this.path = undefined;

                const {defaultProtocol, onProtocolChange, protocols} = this.props;
                this.selectedProtocol = defaultProtocol || protocols[0];

                if (onProtocolChange) {
                    onProtocolChange(this.selectedProtocol);
                }

                return;
            }

            const {onProtocolChange, protocols, value} = this.props;

            if (value === this.url) {
                return;
            }

            const protocol = protocols.find((protocol) => url && url.startsWith(protocol));
            if (!protocol) {
                log.warn('The URL "' + url + '" has a protocol type not supported by this instance.');
            }

            this.selectedProtocol = protocol || this.selectedProtocol;
            this.path = url.substring(protocol ? protocol.length : 0);

            this.validUrl = this.isValidUrl(this.url);

            if (onProtocolChange) {
                onProtocolChange(protocol);
            }
        },

        get url(): string | undefined {
            if (!this.path) {
                return undefined;
            }

            return this.selectedProtocol + this.path;
        },
    },
    setup(self) {
        self.path = undefined;
        self.validUrl = true;

        self.callChangeCallback = () => {
            const {onChange, value} = self.props;

            if (self.url === value) {
                return;
            }

            onChange(self.isValidUrl(self.url) ? self.url : undefined);
        };

        self.handleProtocolChange = action((protocol: string) => {
            const {onBlur, onProtocolChange, protocols} = self.props;

            if (typeof protocol !== 'string' || !protocols.includes(protocol)) {
                throw new Error(
                    'The protocol "' + protocol + '" is not in listed as available protocol (' + protocols.join(',') + ').'
                    + ' This should not happen and is likely a bug.'
                );
            }

            self.selectedProtocol = protocol;

            self.callChangeCallback();

            if (onProtocolChange) {
                onProtocolChange(protocol);
            }

            if (onBlur) {
                onBlur();
            }
        });

        self.handlePathChange = action((event: React.SyntheticEvent<HTMLInputElement>) => {
            const {protocols} = self.props;
            self.path = event.currentTarget.value;

            const path = self.path;

            const protocol = protocols.find((protocol) => path.startsWith(protocol));
            if (protocol) {
                self.selectedProtocol = protocol;
                self.path = path.substring(self.selectedProtocol.length);
            }

            self.callChangeCallback();
        });

        self.handlePathBlur = action(() => {
            const {onBlur, value} = self.props;

            self.validUrl = self.isValidUrl(self.url);

            if (self.url !== value) {
                self.callChangeCallback();
            }

            if (onBlur) {
                onBlur();
            }
        });

        self.selectedProtocol = self.props.defaultProtocol || self.props.protocols[0];
    },
});

decorate(Url, {
    selectedProtocol: observable,
    path: observable,
    validUrl: observable,
    setUrl: action,
    url: computed,
});

export default Url;
