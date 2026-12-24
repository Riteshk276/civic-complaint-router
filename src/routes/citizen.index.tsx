import { createFileRoute } from '@tanstack/react-router';
import { requireCitizen } from '../demo-side';
import { Report } from '../report';

export const Route = createFileRoute('/citizen/')({ beforeLoad: requireCitizen, component: Report });
