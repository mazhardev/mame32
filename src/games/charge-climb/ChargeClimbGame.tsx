import { CampaignGame } from '../_shared/platform/CampaignGame';
import { describe, makeSpec, starts } from './spec';

export default function ChargeClimbGame() {
  return <CampaignGame gameId="charge-climb" makeSpec={makeSpec} starts={starts} describe={describe} maxHeight={0.86} />;
}
