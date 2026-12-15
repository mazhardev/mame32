import { CampaignGame } from '../_shared/platform/CampaignGame';
import { describe, makeSpec, starts } from './spec';

export default function BigHeadKickGame() {
  return <CampaignGame gameId="big-head-kick" makeSpec={makeSpec} starts={starts} describe={describe} maxHeight={0.8} />;
}
