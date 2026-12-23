import { createRootRoute } from '@tanstack/react-router';
import { Frame, Missing } from '../frame';

export const Route = createRootRoute({ component: Frame, notFoundComponent: Missing });
