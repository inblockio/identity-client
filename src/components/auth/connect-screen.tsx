export function ConnectScreen() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-black px-4">
      <div className="flex flex-col items-center gap-6 max-w-sm w-full">
        <div className="flex flex-col items-center gap-2 text-center">
          <h1 className="text-4xl font-semibold tracking-tight text-white">
            Aqua Identity
          </h1>
          <p className="text-base text-gray-400">
            Manage your verifiable identity claims
          </p>
        </div>

        <div className="w-full h-px bg-gray-800" />

        <appkit-button />
      </div>
    </div>
  )
}
