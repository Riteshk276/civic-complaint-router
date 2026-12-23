import { createFileRoute } from '@tanstack/react-router';
import { AgencyDesk } from '../agency';

export const Route = createFileRoute('/agency')({ component: AgencyDesk });
