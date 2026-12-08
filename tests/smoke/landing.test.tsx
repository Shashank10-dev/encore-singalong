import { render, screen } from '@testing-library/react-native';

import Index from '../../app/index';

test('shows the Encore Sing-Along heading on the landing screen', async () => {
  await render(<Index />);

  expect(screen.getByRole('header', { name: 'Encore Sing-Along' })).toBeOnTheScreen();
});
