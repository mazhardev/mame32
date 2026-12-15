import { CampaignGame } from '../_shared/platform/CampaignGame';
import { describe, makeSpec, starts } from './spec';

export default function KabaddiRaidGame() {
  return <CampaignGame gameId="kabaddi-raid" makeSpec={makeSpec} starts={starts} describe={describe} maxHeight={0.86} />;
}
