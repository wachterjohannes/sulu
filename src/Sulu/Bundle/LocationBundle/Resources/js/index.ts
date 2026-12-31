import {fieldRegistry} from 'sulu-admin-bundle/containers';
import {markerIcon} from './components/Map';
import iconUrl from './components/Map/images/marker-icon.png';
import iconRetinaUrl from './components/Map/images/marker-icon-2x.png';
import shadowUrl from './components/Map/images/marker-shadow.png';
import {Location} from './containers/Form';

// set here, because tests cannot import images
Object.assign(markerIcon, {iconRetinaUrl, iconUrl, shadowUrl});

fieldRegistry.add('location', Location);
