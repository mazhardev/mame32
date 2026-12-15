import { CampaignGame } from '../_shared/platform/CampaignGame';
import { describe, makeSpec, starts } from './spec';

export default function BusBoardGame() {
  return <CampaignGame gameId="bus-board" makeSpec={makeSpec} starts={starts} describe={describe} maxHeight={0.86} />;
}
