import { ImageResponse } from 'next/og';

export const runtime = 'nodejs';
export const alt = 'ForgeFit — Build the body. Own the day.';
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = 'image/png';

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          position: 'relative',
          overflow: 'hidden',
          background: '#080808',
          color: '#f4f2f2',
          fontFamily: 'Arial, sans-serif',
        }}
      >
        <div
          style={{
            position: 'absolute',
            right: -130,
            top: -180,
            width: 560,
            height: 560,
            borderRadius: '50%',
            border: '90px solid rgba(226,27,49,.14)',
          }}
        />
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            width: '100%',
            padding: '72px 82px',
            position: 'relative',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <div
              style={{
                width: 52,
                height: 52,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                background: '#e21b31',
                transform: 'skew(-10deg)',
              }}
            >
              <div
                style={{
                  width: 25,
                  height: 25,
                  borderLeft: '5px solid white',
                  borderRight: '5px solid white',
                }}
              />
            </div>
            <span
              style={{
                fontSize: 34,
                fontWeight: 700,
                letterSpacing: 2,
              }}
            >
              FORGE<span style={{ color: '#e21b31' }}>FIT</span>
            </span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <span
              style={{
                color: '#858585',
                fontSize: 18,
                letterSpacing: 4,
                textTransform: 'uppercase',
                marginBottom: 18,
              }}
            >
              Training · Nutrition · Momentum
            </span>
            <span
              style={{
                fontSize: 82,
                lineHeight: 0.95,
                fontWeight: 800,
                textTransform: 'uppercase',
                letterSpacing: -2,
              }}
            >
              Build the body.
            </span>
            <span
              style={{
                fontSize: 82,
                lineHeight: 1,
                fontWeight: 800,
                textTransform: 'uppercase',
                letterSpacing: -2,
                color: '#e21b31',
              }}
            >
              Own the day.
            </span>
          </div>

          <span style={{ color: '#969696', fontSize: 22 }}>
            One focused workspace for your fitness progress.
          </span>
        </div>
      </div>
    ),
    size
  );
}
