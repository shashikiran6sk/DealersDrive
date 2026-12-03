window.REEL = {
  hud: 'Nov 2026 · Customer car sales',
  title: ['THE FIGHT FOR', '2ND', 'POSITION'],
  lastLabel: "NOV '25",
  cars: [
    { name: 'TATA', now: 66116, last: 56785 },
    { name: 'MAHINDRA', now: 63738, last: 60981 },
    { name: 'HYUNDAI', now: 56543, last: 52744 },
  ],
  voice: {
    voiceId: 'cgSgspJ2msm6clMCkdW9',
    model: 'eleven_multilingual_v2',
    speed: 1.1,
    maxPause: 0.28,
    text:
      "November's car sales are in. The fight for the second position: Tata, Mahindra and Hyundai. " +
      "Make your guess... and they're off! " +
      'Last November, Mahindra won the second position with nearly sixty-one thousand buyers. ' +
      'Tata had fifty-six thousand eight hundred, and Hyundai fifty-two thousand seven hundred. ' +
      "So, can Mahindra do it again? It's neck and neck... and Tata wins, with sixty-six thousand one hundred buyers! " +
      'Did you guess right? Comment below.',
  },
  cues: [
    ['fight', 'fight'],
    ['name0', 'Tata,'],
    ['name1', 'Mahindra'],
    ['name2', 'Hyundai.'],
    ['guess', 'Make'],
    ['off', 'off!'],
    ['last', 'Last'],
    ['lastNum1', 'sixty-one'],
    ['lastNum0', 'fifty-six'],
    ['lastNum2', 'fifty-two'],
    ['again', 'So,'],
    ['neck', "It's"],
    ['cross', 'Tata'],
    ['winnerNum', 'sixty-six'],
    ['did', 'Did'],
    ['tell', 'Comment'],
  ],
  captions: [
    ['guess', 'off+0.4', 'GUESS THE WINNER'],
    ['last', 'again-0.05', "NOV '25: MAHINDRA 2ND"],
    ['neck', 'cross', 'NECK AND NECK'],
    ['cross+0.03', 'did-0.05', 'TATA WINS'],
    ['did', 'tell-0.03', 'DID YOU GUESS RIGHT?'],
    ['tell', 'end+0.5', 'COMMENT BELOW'],
  ],
  drama: [
    { car: 0, at: 'last+5.1', width: 3.6, amp: -0.045 },
    { car: 1, at: 'last+4.1', width: 3.4, amp: 0.05 },
    { car: 1, at: 'neck-0.07', width: 1.1, amp: 0.045 },
    { car: 2, at: 'lastNum2+0.1', width: 1.2, amp: 0.02 },
  ],
};
