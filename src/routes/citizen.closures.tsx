import { createFileRoute } from '@tanstack/react-router';
import { requireCitizen } from '../demo-side';

import { Closures } from '../closures';

export const Route = createFileRoute('/citizen/closures')({ beforeLoad: requireCitizen, component: Closures });
