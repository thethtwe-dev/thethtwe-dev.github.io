import { ShieldCheck } from 'lucide-react';

import { Badge } from '@/components/ui/Badge';

export function PrivacyBadge({ className }: { className?: string }) {
  return (
    <Badge variant="accent" className={className}>
      <ShieldCheck aria-hidden="true" />
      100% Client-Side · No Data Leaves Your Browser
    </Badge>
  );
}
