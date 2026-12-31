import {Menu} from 'sulu-admin-bundle/components';
import DownloadListItem from './DownloadListItem';
import type {ComponentProps, ReactElement} from 'react';

type DownloadItem = ReactElement<ComponentProps<typeof DownloadListItem>>;

type DividerItem = ReactElement<ComponentProps<typeof Menu.Divider>>;

type DownloadItems = Array<ReactElement<ComponentProps<typeof DownloadListItem>>>;

export type DownloadItemsList = Array<DownloadItem | DividerItem | DownloadItems>;
