//
//  Home.swift
//  NotebookiOS
//
//  The logged-in screen (same as "/" on the web): who is logged in,
//  the temporary /authed API check, and Log out.
//

import SwiftUI
import FirebaseAuth  // for user.email (MemberImportVisibility needs the explicit import)

// The JSON the API's /authed endpoint returns: { "uid": "...", "email": "..." }
struct AuthedResult: Decodable {
    let uid: String
    let email: String?
}

struct Home: View {
    @Environment(AuthStore.self) private var authStore

    @State private var apiResult: AuthedResult?
    @State private var apiError: String?

    var body: some View {
        ZStack {
            Color(.systemGroupedBackground)
                .ignoresSafeArea()

            VStack(alignment: .leading, spacing: 0) {
                Text("Pocket Notebook")
                    .font(.largeTitle)
                    .fontWeight(.bold)
                    .padding(.bottom, 28)

                Text("Logged in as")
                    .foregroundStyle(.secondary)
                Text(authStore.user?.email ?? "")
                    .font(.headline)
                    .padding(.bottom, 24)

                // Temporary: shows what the API's /authed endpoint says about this user.
                VStack(alignment: .leading, spacing: 6) {
                    Text("API check (/authed)")
                        .font(.subheadline)
                        .fontWeight(.semibold)

                    if let apiResult {
                        Text("✓ Verified — uid: \(apiResult.uid), email: \(apiResult.email ?? "none")")
                            .foregroundStyle(.green)
                    } else if let apiError {
                        Text(apiError)
                            .foregroundStyle(.red)
                    } else {
                        Text("Checking…")
                            .foregroundStyle(.secondary)
                    }
                }
                .font(.subheadline)
                .padding()
                .frame(maxWidth: .infinity, alignment: .leading)
                .background(Color.white)
                .clipShape(RoundedRectangle(cornerRadius: 12))
                .padding(.bottom, 28)

                // signOut makes AuthStore's listener set user to nil,
                // so NotebookiOSApp switches back to Login.
                Button(action: {
                    try? authStore.signOut()
                }) {
                    Text("Log out")
                        .font(.headline)
                        .foregroundStyle(Color("BrandBlue"))
                        .frame(maxWidth: .infinity)
                        .frame(height: 50)
                        .background(Color.white)
                        .clipShape(RoundedRectangle(cornerRadius: 12))
                }

                Spacer()
            }
            .padding(.horizontal, 20)
            .padding(.top, 100)
        }
        // .task runs when Home appears (like the useEffect on the web) and is
        // cancelled automatically if the view goes away.
        .task {
            await checkApi()
        }
    }

    private func checkApi() async {
        do {
            let (data, response) = try await APIClient.fetchWithAuth(path: "/authed")
            guard (200..<300).contains(response.statusCode) else {
                apiError = "API check failed (\(response.statusCode))"
                return
            }
            apiResult = try JSONDecoder().decode(AuthedResult.self, from: data)
        } catch {
            apiError = "API check failed (could not reach the API)"
        }
    }
}
