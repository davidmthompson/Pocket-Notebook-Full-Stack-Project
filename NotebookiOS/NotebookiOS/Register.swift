//
//  Register.swift
//  NotebookiOS
//
//  Create-account screen, pushed from Login. Same look as Login.
//

import SwiftUI

struct Register: View {
    @Environment(AuthStore.self) private var authStore
    // Pops this screen off the NavigationStack, back to Login.
    @Environment(\.dismiss) private var dismiss

    @State private var email: String = ""
    @State private var password: String = ""
    @State private var confirmPassword: String = ""
    @State private var errorMessage: String?

    var body: some View {
        ZStack {
            Color(.systemGroupedBackground)
                .ignoresSafeArea()

            VStack(spacing: 0) {
                Image("Logo")
                    .resizable()
                    .scaledToFit()
                    .frame(width: 72, height: 72)
                    .clipShape(RoundedRectangle(cornerRadius: 18))
                    .padding(.bottom, 20)

                Text("Create account")
                    .font(.largeTitle)
                    .fontWeight(.bold)
                    .padding(.bottom, 8)

                Text("Your notes, on every device.")
                    .foregroundStyle(.secondary)
                    .padding(.bottom, 28)

                // The white card: three fields with dividers between them.
                VStack(spacing: 0) {
                    TextField("Email", text: $email)
                        .textInputAutocapitalization(.never)
                        .keyboardType(.emailAddress)
                        .autocorrectionDisabled()
                        .padding()

                    Divider()
                        .padding(.leading)

                    SecureField("Password (at least 6 characters)", text: $password)
                        .padding()

                    Divider()
                        .padding(.leading)

                    SecureField("Confirm password", text: $confirmPassword)
                        .padding()
                }
                .background(Color.white)
                .clipShape(RoundedRectangle(cornerRadius: 12))

                // Only shown when something went wrong.
                if let errorMessage {
                    Text(errorMessage)
                        .foregroundStyle(.red)
                        .frame(maxWidth: .infinity, alignment: .leading)
                        .padding(.top, 12)
                }

                Button(action: {
                    Task { await register() }
                }) {
                    Text("Create account")
                        .font(.headline)
                        .foregroundStyle(.white)
                        .frame(maxWidth: .infinity)
                        .frame(height: 50)
                        .background(Color("BrandBlue"))
                        .clipShape(RoundedRectangle(cornerRadius: 12))
                }
                .padding(.top, 28)
                .padding(.bottom, 20)

                HStack(spacing: 4) {
                    Text("Already have an account?")
                        .foregroundStyle(.secondary)
                    Button("Log in") {
                        dismiss()
                    }
                    .foregroundStyle(Color("BrandBlue"))
                }

                Spacer()
            }
            .padding(.horizontal, 20)
            .padding(.top, 40)
        }
    }

    private func register() async {
        errorMessage = nil

        // The one check done before calling Firebase. Firebase itself
        // enforces the 6-character minimum (weakPassword error).
        guard password == confirmPassword else {
            errorMessage = "Passwords do not match."
            return
        }

        do {
            try await authStore.register(email: email, password: password)
            // On success AuthStore's listener sets user, and the app switches to Home.
        } catch {
            errorMessage = AuthStore.message(for: error)
        }
    }
}

#Preview {
    NavigationStack {
        Register()
    }
    .environment(AuthStore())
}
