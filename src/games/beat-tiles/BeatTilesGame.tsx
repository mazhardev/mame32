import { CampaignGame } from '../_shared/platform/CampaignGame';
import { describe, makeSpec, starts } from './spec';

export default function BeatTilesGame() {
  return <CampaignGame gameId="beat-tiles" makeSpec={makeSpec} starts={starts} describe={describe} maxHeight={0.86} />;
}
