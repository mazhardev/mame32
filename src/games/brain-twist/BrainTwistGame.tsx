import { CampaignGame } from '../_shared/platform/CampaignGame';
import { START_POINTS, describe, makeSpec } from './spec';

export default function BrainTwistGame() {
  return <CampaignGame gameId="brain-twist" makeSpec={makeSpec} starts={START_POINTS} describe={describe} maxHeight={0.8} />;
}
