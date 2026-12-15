import { CampaignGame } from '../_shared/platform/CampaignGame';
import { describe, makeSpec, starts } from './spec';

export default function HandRushGame() {
  return <CampaignGame gameId="hand-rush" makeSpec={makeSpec} starts={starts} describe={describe} maxHeight={0.86} />;
}
