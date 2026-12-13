/**
 * CentennialInvite — "One hundred veils. One hundred years."
 *
 * Sent: to the full subscriber list on centennial edition launch.
 * The edition number and the centennial dates belong on the paper card.
 */

import BaseLayout, {
  Heading,
  Subhead,
  Paragraph,
  Button,
  GoldLine,
  Signoff,
  SITE,
  EMAIL_COLORS,
} from "./BaseLayout";

interface Props {
  firstName?: string;
  remaining?: number; // optional — piece count remaining
}

export default function CentennialInvite({ firstName, remaining }: Props) {
  return (
    <BaseLayout
      preheader="A lace veil and a hand-numbered card for one hundred years of faith."
      title="One hundred veils · One hundred years"
    >
      <Subhead>Centennial · 1926 – 2026</Subhead>
      <Heading italic>One hundred veils. <br />One hundred years.</Heading>
      <GoldLine />

      <Paragraph>
        {firstName ? `${firstName}, this` : "This"} year La Luz del Mundo — the
        church our family has worshipped in for three generations — turns one
        hundred. We do not take that lightly.
      </Paragraph>

      <Paragraph>
        Our commemorative design pairs a veil edged in gold-toned thread
        with a keepsake card. We number each card by hand, from 1/100 to
        100/100, beside the dates{" "}
        <em style={{ color: EMAIL_COLORS.burgundy }}>1926 – 2026</em>.
      </Paragraph>

      {/* Hero card */}
      <table
        role="presentation"
        cellPadding={0}
        cellSpacing={0}
        border={0}
        width="100%"
        style={{ margin: "24px 0" }}
      >
        <tbody>
          <tr>
            <td
              style={{
                padding: 32,
                background: `linear-gradient(135deg, ${EMAIL_COLORS.charcoal}, ${EMAIL_COLORS.burgundy})`,
                borderRadius: 16,
                textAlign: "center",
                color: "#fff",
              }}
            >
              <p
                style={{
                  margin: 0,
                  fontSize: 10,
                  letterSpacing: "0.4em",
                  textTransform: "uppercase",
                  color: EMAIL_COLORS.goldLight,
                  fontWeight: 600,
                }}
              >
                Commemorative Edition
              </p>
              <p
                style={{
                  margin: "12px 0 4px",
                  fontFamily: "'Playfair Display', Georgia, serif",
                  fontSize: 44,
                  fontStyle: "italic",
                  color: "#fff",
                  lineHeight: 1.05,
                }}
              >
                100 / 100
              </p>
              <p
                style={{
                  margin: "0 0 4px",
                  fontSize: 12,
                  letterSpacing: "0.25em",
                  textTransform: "uppercase",
                  color: EMAIL_COLORS.goldLight,
                }}
              >
                Centennial series
              </p>
              {remaining !== undefined && (
                <p
                  style={{
                    margin: "16px 0 0",
                    fontSize: 12,
                    color: "#fff",
                    opacity: 0.85,
                  }}
                >
                  {remaining} of 100 remaining
                </p>
              )}
            </td>
          </tr>
        </tbody>
      </table>

      <Paragraph>
        For every veil you buy, we set one aside for a sister in another
        church community.
      </Paragraph>

      <ul
        style={{
          paddingLeft: 20,
          margin: "0 0 20px",
          fontSize: 14,
          lineHeight: 1.9,
          color: EMAIL_COLORS.warmGray,
        }}
      >
        <li>Shoulder-length lace chalina with a scalloped edge.</li>
        <li>Hand-numbered keepsake card.</li>
        <li>Silk pouch and a letter from our family.</li>
      </ul>

      <Button href={`${SITE}/centennial`}>See the Centennial design</Button>

      <Paragraph>
        A century of Sunday mornings, sung hymns, and grandmothers folding
        tissue paper. If you wear one, you will carry it.
      </Paragraph>

      <Signoff note="With reverence," />
    </BaseLayout>
  );
}
