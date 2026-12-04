export type UserRole = 'CUSTOMER' | 'BOOSTER' | 'STAFF' | 'ADMIN';

export type SemanticTone = 'cyan' | 'emerald' | 'amber' | 'rose' | 'purple' | 'blue' | 'zinc';

export interface ActionResult {
  ok: boolean;
  message: string;
}
