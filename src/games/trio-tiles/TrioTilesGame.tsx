import { CampaignGame } from '../_shared/platform/CampaignGame';
import { describe, makeSpec, starts } from './spec';

export default function TrioTilesGame() {
  return <CampaignGame gameId="trio-tiles" makeSpec={makeSpec} starts={starts} describe={describe} maxHeight={0.86} />;
}
