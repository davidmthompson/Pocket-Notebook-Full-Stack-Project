//
//  Login.swift
//  NotebookiOS
//
//  Created by David Thompson on 12/3/26.
//

import SwiftUI

struct Login: View {
    @Environment(AuthStore.self) private var authStore

    // What the user types into the two fields.
    @State private var email: String = ""
    @State private var password: String = ""
    // nil = no error; otherwise shown in red under the card.
    @State private var errorMessage: String?

    var body: some View {
        // ZStack lets the grey background fill the whole screen behind the content.
        ZStack {
            Color(.systemGroupedBackground)
                .ignoresSafeArea()

            VStack(spacing: 0) {
                // Logo: the PNG is 512x512, so make it resizable and size it down.
                Image("Logo")
                    .resizable()
                    .scaledToFit()
                    .frame(width: 72, height: 72)
                    .clipShape(RoundedRectangle(cornerRadius: 18))
                    .padding(.bottom, 20)

                Text("Pocket Notebook")
                    .font(.largeTitle)
                    .fontWeight(.bold)
                    .padding(.bottom, 8)

                Text("Log in to see your notes.")
                    .foregroundStyle(.secondary)
                    .padding(.bottom, 28)

                // The white card: both fields stacked with a divider between them.
                VStack(spacing: 0) {
                    TextField("Email", text: $email)
                        .textInputAutocapitalization(.never)
                        .keyboardType(.emailAddress)
                        .autocorrectionDisabled()
                        .padding()

                    Divider()
                        .padding(.leading)

                    SecureField("Password", text: $password)
                        .padding()
                }
                .background(Color.white)
                .clipShape(RoundedRectangle(cornerRadius: 12))

                if let errorMessage {
                    Text(errorMessage)
                        .foregroundStyle(.red)
                        .frame(maxWidth: .infinity, alignment: .leading)
                        .padding(.top, 12)
                }

                // Full-width blue "Log in" button.
                // Task {} is needed because a button action can't be async itself.
                Button(action: {
                    Task { await logIn() }
                }) {
                    Text("Log in")
                        .font(.headline)
                        .foregroundStyle(.white)
                        .frame(maxWidth: .infinity)
                        .frame(height: 50)
                        .background(Color("BrandBlue"))
                        .clipShape(RoundedRectangle(cornerRadius: 12))
                }
                .padding(.top, 28)
                .padding(.bottom, 20)

                // Pushes Register onto the NavigationStack set up in NotebookiOSApp.
                NavigationLink("Create account") {
                    Register()
                }
                .foregroundStyle(Color("BrandBlue"))

                // Pushes everything up towards the top, like the mockup.
                Spacer()
            }
            .padding(.horizontal, 20)
            .padding(.top, 100)
        }
    }

    private func logIn() async {
        errorMessage = nil
        do {
            try await authStore.signIn(email: email, password: password)
            // On success AuthStore's listener sets user, and the app switches to Home.
        } catch {
            errorMessage = AuthStore.message(for: error)
        }
    }
}

#Preview {
    NavigationStack {
        Login()
    }
    .environment(AuthStore())
}
