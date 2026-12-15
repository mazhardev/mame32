import { CampaignGame } from '../_shared/platform/CampaignGame';
import { describe, makeSpec, starts } from './spec';

export default function CrashDerbyGame() {
  return <CampaignGame gameId="crash-derby" makeSpec={makeSpec} starts={starts} describe={describe} maxHeight={0.8} />;
}
