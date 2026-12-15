import { CampaignGame } from '../_shared/platform/CampaignGame';
import { describe, makeSpec, starts } from './spec';

export default function CarBallGame() {
  return <CampaignGame gameId="car-ball" makeSpec={makeSpec} starts={starts} describe={describe} maxHeight={0.8} />;
}
