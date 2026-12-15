import { CampaignGame } from '../_shared/platform/CampaignGame';
import { describe, makeSpec, starts } from './spec';

export default function ShelfSortGame() {
  return <CampaignGame gameId="shelf-sort" makeSpec={makeSpec} starts={starts} describe={describe} maxHeight={0.86} />;
}
