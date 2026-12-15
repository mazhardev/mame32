import { CampaignGame } from '../_shared/platform/CampaignGame';
import { describe, makeSpec, starts } from './spec';

export default function WobbleRaceGame() {
  return <CampaignGame gameId="wobble-race" makeSpec={makeSpec} starts={starts} describe={describe} maxHeight={0.86} />;
}
