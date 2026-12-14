import { CampaignGame } from '../_shared/platform/CampaignGame';
import { START_POINTS, describe, makeSpec } from './spec';

export default function HueHideGame() {
  return <CampaignGame gameId="hue-hide" makeSpec={makeSpec} starts={START_POINTS} describe={describe} maxHeight={0.8} />;
}
