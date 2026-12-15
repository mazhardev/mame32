import { CampaignGame } from '../_shared/platform/CampaignGame';
import { describe, makeSpec, starts } from './spec';

export default function PeakGrindGame() {
  return <CampaignGame gameId="peak-grind" makeSpec={makeSpec} starts={starts} describe={describe} maxHeight={0.86} />;
}
