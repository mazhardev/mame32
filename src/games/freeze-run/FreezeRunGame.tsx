import { CampaignGame } from '../_shared/platform/CampaignGame';
import { describe, makeSpec, starts } from './spec';

export default function FreezeRunGame() {
  return <CampaignGame gameId="freeze-run" makeSpec={makeSpec} starts={starts} describe={describe} maxHeight={0.86} />;
}
