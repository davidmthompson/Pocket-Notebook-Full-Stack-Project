//
//  Item.swift
//  NotebookiOS
//
//  Created by Morgan Pritchard on 11/29/26.
//

import Foundation
import SwiftData

@Model
final class Item {
    var timestamp: Date
    
    init(timestamp: Date) {
        self.timestamp = timestamp
    }
}
