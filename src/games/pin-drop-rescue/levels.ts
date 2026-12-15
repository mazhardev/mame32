/**
 * Pin Drop Rescue levels. Each map is 12 × 18 blocks:
 * # wall, g gold, w water, l lava, s stone, H the hero's room, a–f pins.
 */
export interface PinLevel {
  name: string;
  map: string[];
}

const room = ['#          #', '#          #', '#          #', '#HHHHHHHHHH#', '#HHHHHHHHHH#', '#HHHHHHHHHH#', '#HHHHHHHHHH#', '############'];

export const LEVELS: PinLevel[] = [
  {
    name: 'First pull',
    map: ['############', '#          #', '#  gggggg  #', '#  gggggg  #', '#  gggggg  #', '#aaaaaaaaaa#', '#          #', '#          #', '#          #', '#          #', ...room],
  },
  {
    name: 'Pick a pin',
    map: ['############', '#    ##    #', '# gg ## ll #', '# gg ## ll #', '# gg ## ll #', '#aaaa##bbbb#', '#          #', '#          #', '#          #', '#          #', ...room],
  },
  {
    name: 'Cool it down',
    map: ['############', '#gggg#www###', '#gggg#www###', '#gggg#www###', '#aaaa#www###', '#llll#www###', '#llll#ccc###', '#bbbb#   ###', '#    #   ###', '#          #', ...room],
  },
  {
    name: 'Two hot spots',
    map: ['############', '#www#gggg#l#', '#www#gggg#l#', '#www#aaaa#l#', '#www#llll#l#', '#www#bbbb#d#', '#ccc#    # #', '#   #    # #', '#          #', '#          #', ...room],
  },
  {
    name: 'Water on top',
    map: ['############', '#  #wwww#  #', '#  #wwww#  #', '#  #wwww#  #', '#  #aaaa#  #', '#  #llll#  #', '#  #bbbb#  #', '#gg#    #gg#', '#gg#    #gg#', '#cc#    #dd#', ...room],
  },
  {
    name: 'Holding pen',
    map: ['############', '#gggg###www#', '#gggg###www#', '#gggg###www#', '#aaaa###ccc#', '#llll#     #', '#llll#     #', '#bbbb#     #', '#    #ddddd#', '#          #', ...room],
  },
  {
    name: 'Double gold',
    map: ['############', '#ggg#ggg#ll#', '#ggg#ggg#ll#', '#aaa#bbb#ll#', '#www#www#ll#', '#www#www#ll#', '#ddd#eee#cc#', '#          #', '#          #', '#          #', ...room],
  },
  {
    name: 'Layer cake',
    map: ['############', '###gggggg###', '###gggggg###', '###aaaaaa###', '###wwwwww###', '###wwwwww###', '###bbbbbb###', '###llllll###', '###cccccc###', '#          #', ...room],
  },
  {
    name: 'Lava rain',
    map: ['############', '#llllllllll#', '#aaaaaaaaaa#', '#          #', '#ww######gg#', '#ww#    #gg#', '#ww#    #gg#', '#bb#    #cc#', '#          #', '#          #', ...room],
  },
  {
    name: 'Last stand',
    map: ['############', '#ggg#lll#ww#', '#ggg#lll#ww#', '#ggg#lll#ww#', '#aaa#bbb#ww#', '#lll#   #ww#', '#ccc#   #ww#', '#   #   #dd#', '#   #   #  #', '#          #', ...room],
  },
];
