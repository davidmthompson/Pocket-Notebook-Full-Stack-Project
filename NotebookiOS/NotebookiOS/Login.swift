//
//  Login.swift
//  NotebookiOS
//
//  Created by David Thompson on 12/3/26.
//

import SwiftUI

struct Login: View {
    // 1. Add @State properties so you can actually type in the fields
    @State private var email: String = ""
    @State private var password: String = ""

    var body: some View {
        // 2. Wrap everything in a VStack so elements stack vertically
        VStack(spacing: 16) {
            Image("Logo")
            
            Text("Pocket Notebook")
                .font(.largeTitle)
                .fontWeight(.bold)
            
            // 3. Bind the fields to your @State variables using $
            TextField("Email", text: $email)
                .textFieldStyle(.roundedBorder)
                .textInputAutocapitalization(.never)
                .keyboardType(.emailAddress)
            
            SecureField("Password", text: $password)
                .textFieldStyle(.roundedBorder)
            
            // 4. Fix the Button syntax: Action in {}, Label in {}, Modifier outside
            Button(action: {
                print("Logging in with \(email)")
            }) {
                Text("Log In")
                    .frame(maxWidth: .infinity)
            }
            .buttonStyle(.borderedProminent)
        }
        .padding()
    }
}

#Preview {
    Login()
}
