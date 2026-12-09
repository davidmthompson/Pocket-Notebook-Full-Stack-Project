//
//  NoteColor+Shades.swift
//  NotebookiOS
//
//  The SwiftUI colours for each NoteColor (same hex values as the web's lib/noteColors.ts).
//

import SwiftUI

extension NoteColor {
    // Card and editor background.
    var card: Color {
        switch self {
        case .yellow: Color(hex: 0xFBEDB3)
        case .blue: Color(hex: 0xCFE2FB)
        case .green: Color(hex: 0xD3F0DC)
        case .pink: Color(hex: 0xF9D6E1)
        case .gray: Color(hex: 0xE6E7EA)
        }
    }

    // The darker area behind a photo.
    var photo: Color {
        switch self {
        case .yellow: Color(hex: 0xEADBA0)
        case .blue: Color(hex: 0xB9CBE6)
        case .green: Color(hex: 0xBFDBC8)
        case .pink: Color(hex: 0xE6C2CE)
        case .gray: Color(hex: 0xD2D4D8)
        }
    }

    // The swatch's thin outline in the editor.
    var border: Color {
        switch self {
        case .yellow: Color(hex: 0xE2CF7E)
        case .blue: Color(hex: 0xA9C2E6)
        case .green: Color(hex: 0xA8D2B5)
        case .pink: Color(hex: 0xE5AFC0)
        case .gray: Color(hex: 0xC5C7CC)
        }
    }

    // For VoiceOver ("Blue").
    var label: String { rawValue.capitalized }
}

extension Color {
    // Color(hex: 0xCFE2FB): splits the number into its red, green and blue bytes.
    init(hex: UInt32) {
        self.init(
            red: Double((hex >> 16) & 0xFF) / 255,
            green: Double((hex >> 8) & 0xFF) / 255,
            blue: Double(hex & 0xFF) / 255
        )
    }
}
