import { CampaignGame } from '../_shared/platform/CampaignGame';
import { describe, makeSpec, starts } from './spec';

export default function CardCrawlGame() {
  return <CampaignGame gameId="card-crawl" makeSpec={makeSpec} starts={starts} describe={describe} maxHeight={0.86} />;
}
