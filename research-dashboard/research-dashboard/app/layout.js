export const metadata = { title: "Research Dashboard", description: "Web3 Alpha Research & Tracker" }
export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body style={{ margin: 0, background: "#080B12" }}>{children}</body>
    </html>
  )
}
