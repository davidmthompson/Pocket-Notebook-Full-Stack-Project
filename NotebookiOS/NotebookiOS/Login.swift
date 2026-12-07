//
//  Login.swift
//  NotebookiOS
//
//  Created by David Thompson on 12/3/26.
//

import SwiftUI

struct Login: View {
    // What the user types into the two fields.
    @State private var email: String = ""
    @State private var password: String = ""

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
                .padding(.bottom, 28)

                // Full-width blue "Log in" button.
                Button(action: {
                    print("Logging in with \(email)")
                }) {
                    Text("Log in")
                        .font(.headline)
                        .foregroundStyle(.white)
                        .frame(maxWidth: .infinity)
                        .frame(height: 50)
                        .background(Color("BrandBlue"))
                        .clipShape(RoundedRectangle(cornerRadius: 12))
                }
                .padding(.bottom, 20)

                // "Create account" text link (no action yet).
                Button("Create account") {
                    print("Create account tapped")
                }
                .foregroundStyle(Color("BrandBlue"))

                // Pushes everything up towards the top, like the mockup.
                Spacer()
            }
            .padding(.horizontal, 20)
            .padding(.top, 100)
        }
    }
}

#Preview {
    Login()
}
