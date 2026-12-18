import { render, screen } from '@testing-library/react-native';

import { ScreenBackgroundGlow } from '../../../src/layout/components/ScreenBackgroundGlow.component';
import { AppClientsContext } from '../../../src/app.context';
import { ThemeChoiceProvider } from '../../../src/theme/components/ThemeChoiceProvider.component';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { ThemeChoiceFake } from '../../_fakes/theme/theme-choice.fake';

describe('screen background glow', () => {
  it('draws the honey glows in the light theme', async () => {
    const clients = createAppClientsFake({ themeChoice: new ThemeChoiceFake('light') });
    await render(
      <AppClientsContext value={clients}>
        <ThemeChoiceProvider>
          <ScreenBackgroundGlow />
        </ThemeChoiceProvider>
      </AppClientsContext>
    );

    const glow0 = screen.getByTestId('screen-background-glow-light-0');
    const glow1 = screen.getByTestId('screen-background-glow-light-1');
    const glow2 = screen.getByTestId('screen-background-glow-light-2');

    expect(glow0).toHaveStyle({ top: -200, right: -220, width: 560, height: 460 });
    expect(glow1).toHaveStyle({ top: 300, left: -260, width: 480, height: 480 });
    expect(glow2).toHaveStyle({ bottom: -180, right: -120, width: 520, height: 360 });

    expect(glow0.props.style).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          backgroundImage:
            'radial-gradient(closest-side, rgba(245, 196, 106, 0.7), ' + 'rgba(245, 196, 106, 0))',
          filter: 'blur(34px)',
        }),
      ])
    );
    expect(glow1.props.style).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          backgroundImage:
            'radial-gradient(closest-side, rgba(247, 221, 160, 0.48999999999999994), ' +
            'rgba(247, 221, 160, 0))',
          filter: 'blur(40px)',
        }),
      ])
    );
    expect(glow2.props.style).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          backgroundImage:
            'radial-gradient(closest-side, rgba(242, 181, 145, 0.5599999999999999), ' +
            'rgba(242, 181, 145, 0))',
          filter: 'blur(36px)',
        }),
      ])
    );
  });

  it('draws the moonlight glows in the dark theme', async () => {
    const clients = createAppClientsFake({ themeChoice: new ThemeChoiceFake('dark') });
    await render(
      <AppClientsContext value={clients}>
        <ThemeChoiceProvider>
          <ScreenBackgroundGlow />
        </ThemeChoiceProvider>
      </AppClientsContext>
    );

    const glow0 = screen.getByTestId('screen-background-glow-dark-0');
    const glow1 = screen.getByTestId('screen-background-glow-dark-1');
    const glow2 = screen.getByTestId('screen-background-glow-dark-2');

    expect(glow0).toHaveStyle({ bottom: -200, right: -220, width: 560, height: 460 });
    expect(glow1).toHaveStyle({ bottom: 300, left: -260, width: 480, height: 480 });
    expect(glow2).toHaveStyle({ top: -180, right: -120, width: 520, height: 360 });

    expect(glow0.props.style).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          backgroundImage:
            'radial-gradient(closest-side, rgba(240, 240, 236, 0.26), ' + 'rgba(240, 240, 236, 0))',
          filter: 'blur(34px)',
        }),
      ])
    );
    expect(glow1.props.style).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          backgroundImage:
            'radial-gradient(closest-side, rgba(226, 226, 222, 0.15), ' + 'rgba(226, 226, 222, 0))',
          filter: 'blur(40px)',
        }),
      ])
    );
    expect(glow2.props.style).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          backgroundImage:
            'radial-gradient(closest-side, rgba(210, 212, 218, 0.15), ' + 'rgba(210, 212, 218, 0))',
          filter: 'blur(36px)',
        }),
      ])
    );
  });
});
