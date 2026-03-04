export const verifyEmailTpl = ({ name = "", link }) => ({
  subject: "Verify your email",
  html: `
    <div style="font-family:Arial;line-height:1.6">
      <p>Hi ${name || "there"},</p>
      <p>Please verify your email:</p>
      <p><a href="${link}">${link}</a></p>
    </div>
  `,
  text: `Verify your email: ${link}`,
});

export const inviteTpl = ({ inviteType, link }) => ({
  subject: `You're invited (${inviteType})`,
  html: `
    <div style="font-family:Arial;line-height:1.6">
      <p>You received a ${inviteType} invite.</p>
      <p>Register here:</p>
      <p><a href="${link}">${link}</a></p>
    </div>
  `,
  text: `You received a ${inviteType} invite. Register here: ${link}`,
});

export const subuserCreatedTpl = ({ adminName = "", subuserEmail, subuserName = "" }) => ({
  subject: "New subuser registered",
  html: `
    <div style="font-family:Arial;line-height:1.6">
      <p>Hi ${adminName || "Admin"},</p>
      <p>New subuser registered:</p>
      <ul>
        <li>Name: ${subuserName || "-"}</li>
        <li>Email: ${subuserEmail}</li>
      </ul>
    </div>
  `,
  text: `New subuser registered. Name: ${subuserName || "-"} Email: ${subuserEmail}`,
});