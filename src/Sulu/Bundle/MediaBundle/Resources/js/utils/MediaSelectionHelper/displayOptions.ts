import type {DisplayOption} from '../../types';

const displayOptions: {[key in DisplayOption]: {icon: string, title: string}} = {
    leftTop: {icon: 'su-display-top-left', title: 'sulu_media.left_top'},
    top: {icon: 'su-display-top-center', title: 'sulu_media.top'},
    rightTop: {icon: 'su-display-top-right', title: 'sulu_media.right_top'},
    left: {icon: 'su-display-center-left', title: 'sulu_media.left'},
    middle: {icon: 'su-display-center-center', title: 'sulu_media.middle'},
    right: {icon: 'su-display-center-right', title: 'sulu_media.right'},
    leftBottom: {icon: 'su-display-bottom-left', title: 'sulu_media.left_bottom'},
    bottom: {icon: 'su-display-bottom-center', title: 'sulu_media.bottom'},
    rightBottom: {icon: 'su-display-bottom-right', title: 'sulu_media.right_bottom'},
};

export default displayOptions;
