// The prototype's title, scenes and rounds: replace this example. Earlier rounds stay; a new round goes last.
import {shown} from './shown';
import {Prototype, Scene} from './types';

const scenes: Record<string, Scene> = {
  'A card comes in': {
    people: [{name: 'Alice', card: '5'}, {name: 'Bram'}, {name: 'Chiara', watches: true}],
    play: async table => {
      await table.wait(600);
      // Usually the real code asks `shown.option`, and every option plays the same scene
      table.throws('Bram', '8', shown.option === 'B' ? 'LOOP' : 'GLIDE');
    }
  },
  'Many people': {
    people: ['Alice', 'Bram', 'Chiara', 'Dmitri', 'Eun-ji', 'Fatima', 'Guillaume-Alexandre', 'Hana', 'Ines'].map(name => ({name})),
    play: async table => {
      for (const {name} of table.scene.people!) {
        await table.wait(350);
        table.throws(name, '3', shown.option === 'B' ? 'LOOP' : 'GLIDE');
      }
    }
  },
};

export const prototype: Prototype = {
  title: 'Cards coming in',
  scenes,
  rounds: [
    {
      title: 'How a card comes in',
      recommended: 'A',
      options: [
        {id: 'A', note: 'Straight to its seat'},
        {id: 'B', note: 'With a loop on the way'},
      ]
    },
  ]
};
